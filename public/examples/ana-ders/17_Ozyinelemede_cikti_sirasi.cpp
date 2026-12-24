#include <iostream>
using namespace std;

void yazOnce(int n)
{
    if (n == 0)
    {
        return;
    }
    cout << n << " ";
    yazOnce(n - 1);
}
void yazSonra(int n)
{
    if (n == 0)
    {
        return;
    }
    yazSonra(n - 1);
    cout << n << " ";
}

int main()
{
    yazOnce(3);
    cout << endl;
    yazSonra(3);
    cout << endl;
    return 0;
}
