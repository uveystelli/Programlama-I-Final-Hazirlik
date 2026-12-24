#include <iostream>
using namespace std;

int Izle(int n)
{
    if (n == 0)
    {
        return 0;
    }
    cout << n << " ";
    int sonuc = n + Izle(n - 1);
    cout << n << " ";
    return sonuc;
}
int main()
{
    int sonuc = Izle(3);
    cout << endl;
    cout << sonuc << endl;
    return 0;
}
