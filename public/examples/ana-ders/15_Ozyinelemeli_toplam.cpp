#include <iostream>
using namespace std;

int Toplam(int n)
{
    if (n == 0)
    {
        return 0;
    }
    return n + Toplam(n - 1);
}

int main()
{
    cout << Toplam(4) << endl;
    return 0;
}
